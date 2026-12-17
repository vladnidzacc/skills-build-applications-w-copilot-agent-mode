import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectIdArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((member) => typeof member === 'string' && Types.ObjectId.isValid(member));
}

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function activityFocus(type: string) {
  const normalizedType = type.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking'].includes(normalizedType)) {
    return 'endurance';
  }
  return normalizedType;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw badRequest('Activity payload must be an object');
  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    !Types.ObjectId.isValid(userId) ||
    typeof teamId !== 'string' ||
    !Types.ObjectId.isValid(teamId) ||
    typeof type !== 'string' ||
    !type.trim() ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes < 1
  ) {
    throw badRequest('Activity payload is invalid');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw badRequest('Activity user or team does not exist');

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw badRequest('Team payload must be an object');
  const { name, mascot } = input;
  const members = input.members === undefined ? [] : input.members;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof mascot !== 'string' ||
    !mascot.trim() ||
    !isObjectIdArray(members)
  ) {
    throw badRequest('Team payload is invalid');
  }

  const existingMembers = await Promise.all(
    members.map((memberId) => User.exists({ _id: memberId })),
  );
  if (existingMembers.some((member) => !member)) {
    throw badRequest('Team member does not exist');
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map(({ _id }) => _id) } }).select('name').lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  const rankedTeams = totals
    .flatMap(({ _id, totalPoints }) => {
      const teamName = teamNames.get(_id.toString());
      return teamName === undefined ? [] : [{ teamName, totalPoints }];
    })
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName));

  return rankedTeams.map(({ teamName, totalPoints }, index) => ({
    teamName,
    totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw notFound('User not found');

  const [workouts, recentActivities] = await Promise.all([
    Workout.find().sort({ title: 1 }).lean(),
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
  ]);
  const availableFocuses = new Set(workouts.map(({ focus }) => focus.trim().toLowerCase()));
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const goalMatchesWorkout = availableFocuses.has(goalFocus);
  const matchingActivity = recentActivities.find((activity) =>
    availableFocuses.has(activityFocus(activity.type)),
  );
  const focus = goalMatchesWorkout
    ? goalFocus
    : matchingActivity
      ? activityFocus(matchingActivity.type)
      : undefined;
  if (!focus) return [];

  const reason = goalMatchesWorkout
    ? `Recommended for your ${user.fitnessGoal} fitness goal.`
    : `Recommended based on your recent ${matchingActivity?.type} activity.`;

  return workouts
    .filter((workout) => workout.focus.trim().toLowerCase() === focus)
    .map((workout) => ({ ...workout, reason }));
}

export { User };

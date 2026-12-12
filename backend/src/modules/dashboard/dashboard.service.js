import { dashboardRepository } from './dashboard.repository.js';

export function createDashboardService(repository = dashboardRepository) {
  return {
    async summary(userId) {
      const summary = await repository.summary(userId);
      const assignmentCompletionPercentage = summary.totalTasks
        ? Math.round((summary.completedTasks / summary.totalTasks) * 100)
        : 0;
      return { ...summary, assignmentCompletionPercentage };
    },
    today(userId) { return repository.today(userId); },
    upcoming(userId) { return repository.upcoming(userId); },
    statistics(userId) { return repository.weeklyActivity(userId); },
  };
}

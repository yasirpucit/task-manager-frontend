const getTimeOfDay = (hour: number): "morning" | "afternoon" | "evening" => {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
};

export const getGreeting = (date: Date = new Date(), name?: string): string => {
  const greeting = `Good ${getTimeOfDay(date.getHours())}`;
  const trimmedName = name?.trim();
  return trimmedName ? `${greeting}, ${trimmedName}` : greeting;
};

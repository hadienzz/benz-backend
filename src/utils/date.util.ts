const padNumber = (value: number) => value.toString().padStart(2, "0");

export const parseDateOnly = (value: string) =>
  new Date(`${value}T00:00:00.000Z`);

export const parseTimeOnly = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);

  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0, 0));
};

export const formatDateOnly = (value: Date) => value.toISOString().slice(0, 10);

export const formatTimeOnly = (value: Date) => {
  const hours = value.getUTCHours();
  const minutes = value.getUTCMinutes();

  return `${padNumber(hours)}:${padNumber(minutes)}`;
};

export const getDatePartsInTimeZone = (
  value: Date,
  timeZone: string,
): { date: string; time: string } => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(value);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";

  return {
    date: `${year}-${month}-${day}`,
    time: `${hour}:${minute}`,
  };
};

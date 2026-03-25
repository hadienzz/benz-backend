import { randomBytes } from "crypto";

const buildDateSegment = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");

export const generateEntityCode = (prefix: string) => {
  const randomSegment = randomBytes(3).toString("hex").toUpperCase();

  return `${prefix}-${buildDateSegment()}-${randomSegment}`;
};

import { redisConnection } from '../config/redis';

export async function checkAndIncrementHourlyLimit(
  senderEmail: string,
  maxPerHour: number
): Promise<{ allowed: boolean; remainingSeconds: number }> {
  const currentHourKey = `ratelimit:${senderEmail}:${new Date().toISOString().slice(0, 13)}`;

  const count = await redisConnection.incr(currentHourKey);

  if (count === 1) {
    await redisConnection.expire(currentHourKey, 3600);
  }

  const ttl = await redisConnection.ttl(currentHourKey);
  const remainingSeconds = ttl > 0 ? ttl : 60;

  if (count > maxPerHour) {
    return { allowed: false, remainingSeconds };
  }

  return { allowed: true, remainingSeconds: 0 };
}
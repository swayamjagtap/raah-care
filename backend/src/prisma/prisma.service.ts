import 'dotenv/config';
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

export function getPrismaConnectionString(): string {
  return (
    process.env.DATABASE_URL ??
    process.env.DIRECT_URL ??
    'postgresql://localhost:5432/raah_care'
  );
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const connectionString = getPrismaConnectionString();
    const adapter = new PrismaPg({ connectionString });
    super({ adapter });
  }

  async onModuleInit() {
    if (process.env.DATABASE_URL || process.env.DIRECT_URL) {
      try {
        await this.$connect();
      } catch (err) {
        console.warn(
          'PrismaService could not establish startup connection:',
          (err as Error).message,
        );
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

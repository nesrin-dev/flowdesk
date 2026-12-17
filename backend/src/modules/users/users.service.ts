import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }
}

export function toPublicUser(user: { id: string; email: string; fullName: string }) {
  return { id: user.id, email: user.email, fullName: user.fullName };
}
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { User } from '../entities/index.js';
import type { SessionUser } from '../common/auth.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.ds
      .getRepository(User)
      .findOne({ where: { email: email.toLowerCase(), active: true } });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: SessionUser = { sub: user.id, email: user.email, name: user.name, role: user.role };
    const token = await this.jwt.signAsync(payload);
    return { token, user: toPublicUser(payload) };
  }
}

export function toPublicUser(s: SessionUser) {
  return { id: s.sub, email: s.email, name: s.name, role: s.role };
}

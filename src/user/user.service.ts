import { HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './user.schema';

// The DTOs use role/phoneNumber while the schema stores Role/phone.
function toSchemaFields(dto: UpdateUserDto) {
  const { role, phoneNumber, ...rest } = dto;
  return {
    ...rest,
    ...(role !== undefined && { Role: role }),
    ...(phoneNumber !== undefined && { phone: phoneNumber }),
  };
}

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private user: Model<User>) {}

  async create(createUserDto: CreateUserDto) {
    const isEmailExist = await this.user.exists({ email: createUserDto.email });
    if (isEmailExist) {
      throw new HttpException('Email already exists', 400);
    }

    const hashPassword = await bcrypt.hash(createUserDto.password, 10);
    const user = await this.user.create({
      ...toSchemaFields(createUserDto),
      password: hashPassword,
    });

    return { status: 200, message: 'User created successfully', data: user };
  }

  async findAll(query: { limit?: string; page?: string }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

    const users = await this.user
      .find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      status: 200,
      message: 'Users found',
      length: users.length,
      data: users,
    };
  }

  async findOne(id: string) {
    const user = await this.user.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { status: 200, message: 'User found', data: user };
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const fields: Record<string, unknown> = toSchemaFields(updateUserDto);

    if (updateUserDto.email) {
      const owner = await this.user.findOne({ email: updateUserDto.email });
      if (owner && owner.id !== id) {
        throw new HttpException('Email already exists', 400);
      }
    }
    if (updateUserDto.password) {
      fields.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    const user = await this.user.findByIdAndUpdate(id, fields, { new: true });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { status: 200, message: 'User updated successfully', data: user };
  }

  async remove(id: string) {
    const user = await this.user.findByIdAndDelete(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { status: 200, message: 'User deleted successfully' };
  }

  async getMe(payload: { id: string }) {
    const user = await this.user.findById(payload.id);
    if (!user) {
      throw new HttpException('User not found', 404);
    }

    return user;
  }

  async updateMe(payload: { id: string }, updateUserDto: UpdateUserDto) {
    // A user must not change their own role, status or password here
    const allowed = { ...updateUserDto };
    delete allowed.role;
    delete allowed.active;
    delete allowed.password;

    if (allowed.email) {
      const emailOwner = await this.user.findOne({ email: allowed.email });
      if (emailOwner && emailOwner.id !== payload.id) {
        throw new HttpException('Email already exists', 400);
      }
    }

    const user = await this.user.findByIdAndUpdate(
      payload.id,
      toSchemaFields(allowed),
      { new: true },
    );
    if (!user) {
      throw new HttpException('User not found', 404);
    }

    return user;
  }

  async deleteMe(payload: { id: string }): Promise<void> {
    const user = await this.user.findById(payload.id);
    if (!user) {
      throw new HttpException('User not found', 404);
    }
    // Deactivate the account instead of deleting it
    await this.user.updateOne({ _id: payload.id }, { active: 'inactive' });
  }
}

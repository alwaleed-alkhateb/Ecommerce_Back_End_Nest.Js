import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Req,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersGuard } from '../guard/user.guard';
import { Roles } from '../guard/role.decorator';
import { ParseMongoIdPipe } from '../common/parse-mongo-id.pipe';
import type { AuthRequest } from '../guard/auth-request';

// User management is admin-only. Customers sign up through POST /auth/signUp
// and manage their own account through /v1/userMe.
@Controller('user')
@UseGuards(UsersGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  //  @docs   Admin Can create a user (and choose their role)
  //  @Route  POST /user
  //  @access Private [Admin]
  @Post()
  @Roles(['admin'])
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  //  @docs   Admin Can list users
  //  @Route  GET /user?page=&limit=&keyword=
  //  @access Private [Admin]
  @Get()
  @Roles(['admin'])
  findAll(@Query() query: { limit?: string; page?: string; keyword?: string }) {
    return this.userService.findAll(query);
  }

  //  @docs   Admin Can get a user
  //  @Route  GET /user/:id
  //  @access Private [Admin]
  @Get(':id')
  @Roles(['admin'])
  findOne(@Param('id', ParseMongoIdPipe) id: string) {
    return this.userService.findOne(id);
  }

  //  @docs   Admin Can update a user
  //  @Route  PATCH /user/:id
  //  @access Private [Admin]
  @Patch(':id')
  @Roles(['admin'])
  update(
    @Param('id', ParseMongoIdPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(id, updateUserDto);
  }

  //  @docs   Admin Can delete a user
  //  @Route  DELETE /user/:id
  //  @access Private [Admin]
  @Delete(':id')
  @Roles(['admin'])
  remove(@Param('id', ParseMongoIdPipe) id: string, @Req() req: AuthRequest) {
    return this.userService.remove(id, req.user.id);
  }
}

@Controller('v1/userMe')
export class UserMeController {
  constructor(private readonly userService: UserService) {}

  // For User
  //  @docs   Any User can get data on your account
  //  @Route  GET /api/v1/user/me
  //  @access Private [user, admin]
  @Get()
  @Roles(['user', 'admin'])
  @UseGuards(UsersGuard)
  getMe(@Req() req: AuthRequest) {
    return this.userService.getMe(req.user);
  }
  //  @docs   Any User can update data on your account
  //  @Route  PATCH /api/v1/user/me
  //  @access Private [user, admin]
  @Patch()
  @Roles(['user', 'admin'])
  @UseGuards(UsersGuard)
  updateMe(
    @Req() req: AuthRequest,
    @Body()
    updateUserDto: UpdateUserDto,
  ) {
    return this.userService.updateMe(req.user, updateUserDto);
  }
  //  @docs   Any User can unActive your account
  //  @Route  DELETE /api/v1/user/me
  //  @access Private [user]
  @Delete()
  @Roles(['user'])
  @UseGuards(UsersGuard)
  deleteMe(@Req() req: AuthRequest) {
    return this.userService.deleteMe(req.user);
  }
}

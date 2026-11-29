import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { isMongoId } from 'class-validator';

/** Rejects ids that aren't valid Mongo ObjectIds with a 400 instead of a Mongoose cast error (500). */
@Injectable()
export class ParseMongoIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isMongoId(value)) {
      throw new BadRequestException('Invalid id');
    }
    return value;
  }
}

import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { FixResponse } from '@ai-fix/types';
import { CreateFixDto } from './dto/create-fix.dto';
import { FixService } from './fix.service';

/** Thin HTTP edge: bind/validate the DTO, delegate, return 201. No business logic lives here. */
@Controller('api/fix')
export class FixController {
  constructor(private readonly service: FixService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  fix(@Body() body: CreateFixDto): Promise<FixResponse> {
    return this.service.fix(body.code_snippet, body.error_message);
  }
}

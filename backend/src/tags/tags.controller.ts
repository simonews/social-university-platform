import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';

import { CreateTagDto } from './dto/create-tag.dto';
import { QueryTagsDto } from './dto/query-tags.dto';
import { SearchTagsDto } from './dto/search-tags.dto';
import { TagsService } from './tags.service';

@Controller('tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  findMany(@Query() query: QueryTagsDto) {
    return this.tagsService.findMany(query);
  }

  // Declared before ':id' so "search" is not captured as a tag id.
  @Get('search')
  search(@Query() query: SearchTagsDto) {
    return this.tagsService.search(query.q);
  }

  @Post()
  create(@Body() dto: CreateTagDto) {
    return this.tagsService.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tagsService.findOne(id);
  }
}

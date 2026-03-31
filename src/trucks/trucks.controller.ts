import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  getSchemaPath,
} from "@nestjs/swagger";
import { TrucksService } from "./trucks.service";
import { CreateTruckDTO } from "./dto/create-truck.dto";
import { UpdateTruckDTO } from "./dto/update-truck.dto";
import { GetManyTrucksQueryDTO } from "./dto/get-many-trucks-query.dto";
import { Truck } from "./truck.entity";
import { PaginationSwagger } from "../common/swagger/pagination.swagger";
import { errorSchema, successPaginatedSchema, successSchema } from "../common/swagger/api-schemas";

@ApiTags("Trucks")
@Controller("trucks")
@ApiExtraModels(Truck, PaginationSwagger)
export class TrucksController {
  constructor(private readonly trucksService: TrucksService) {}

  @Get()
  @ApiOperation({ summary: "Get a paginated, filtered and sorted list of trucks" })
  @ApiOkResponse({ schema: successPaginatedSchema(getSchemaPath(Truck)) })
  @ApiBadRequestResponse({ schema: errorSchema() })
  public getMany(@Query() query: GetManyTrucksQueryDTO) {
    return this.trucksService.getManyTrucks({
      pagination: {
        page: query.page,
        itemsPerPage: query.itemsPerPage,
      },
      filters: {
        name: query.name,
        uniqueCode: query.uniqueCode,
        status: query.status,
      },
      sort: {
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      },
    });
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single truck by ID" })
  @ApiParam({ name: "id", description: "Truck UUID", format: "uuid" })
  @ApiOkResponse({ schema: successSchema(getSchemaPath(Truck)) })
  @ApiBadRequestResponse({ schema: errorSchema() })
  @ApiNotFoundResponse({ schema: errorSchema() })
  public async getOneById(@Param("id", ParseUUIDPipe) id: string) {
    return { data: await this.trucksService.getOneTruckById(id) };
  }

  @Post()
  @ApiOperation({ summary: "Create a new truck" })
  @ApiCreatedResponse({ schema: successSchema(getSchemaPath(Truck)) })
  @ApiBadRequestResponse({ schema: errorSchema() })
  @ApiConflictResponse({ schema: errorSchema() })
  public async createOne(@Body() body: CreateTruckDTO) {
    return { data: await this.trucksService.createOneTruck(body) };
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a truck — including status transitions" })
  @ApiParam({ name: "id", description: "Truck UUID", format: "uuid" })
  @ApiOkResponse({ schema: successSchema(getSchemaPath(Truck)) })
  @ApiBadRequestResponse({ schema: errorSchema() })
  @ApiNotFoundResponse({ schema: errorSchema() })
  @ApiConflictResponse({ schema: errorSchema() })
  @ApiForbiddenResponse({ schema: errorSchema() })
  public async updateOneById(@Param("id", ParseUUIDPipe) id: string, @Body() body: UpdateTruckDTO) {
    return { data: await this.trucksService.updateTruckById(id, body) };
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a truck by ID" })
  @ApiParam({ name: "id", description: "Truck UUID", format: "uuid" })
  @ApiOkResponse({ schema: successSchema(getSchemaPath(Truck)) })
  @ApiBadRequestResponse({ schema: errorSchema() })
  @ApiNotFoundResponse({ schema: errorSchema() })
  public async deleteOneById(@Param("id", ParseUUIDPipe) id: string) {
    return { data: await this.trucksService.removeTruckById(id) };
  }
}

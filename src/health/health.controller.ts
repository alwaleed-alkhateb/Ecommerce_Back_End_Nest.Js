import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MongooseHealthIndicator,
} from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly mongoose: MongooseHealthIndicator,
  ) {}

  //  @docs   Is this server alive and able to reach MongoDB? (for load balancers)
  //  @Route  GET /health
  //  @access Public
  //  Returns 200 when everything is fine and 503 when MongoDB is unreachable,
  //  so a load balancer stops sending traffic to this instance.
  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.mongoose.pingCheck('mongodb', { timeout: 2000 }),
    ]);
  }
}

/**
 * Cancellation takes no body. The DTO is intentionally empty (rather than
 * removed) so the global ValidationPipe — configured with forbidNonWhitelisted
 * — rejects any stray field such as a leftover `creatorId`. A future optional
 * `reason` can be added here.
 */
export class CancelEventDto {}

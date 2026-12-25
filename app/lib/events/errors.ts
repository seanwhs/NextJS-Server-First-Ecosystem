export class CapacityExceededError extends Error {
  constructor() {
    super('Event is at capacity.');
    this.name = 'CapacityExceededError';
  }
}

export class DuplicateRegistrationError extends Error {
  constructor() {
    super('Already registered.');
    this.name = 'DuplicateRegistrationError';
  }
}

export class EventNotFoundError extends Error {
  constructor(id: string) {
    super(`Event not found: ${id}`);
    this.name = 'EventNotFoundError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message = 'Sign in required.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

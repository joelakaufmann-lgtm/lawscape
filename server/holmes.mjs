import { DurableObject } from 'cloudflare:workers';

// Retain the deployed class and its private storage without running the
// former mail queue or requiring a destructive Durable Object migration.
export class Holmes extends DurableObject {
  async fetch(){return new Response(null,{status:410});}
  async alarm(){}
}

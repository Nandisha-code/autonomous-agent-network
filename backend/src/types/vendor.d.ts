declare module "bcrypt" {
  export function hash(
    data: string,
    saltOrRounds: string | number,
  ): Promise<string>;
  export function compare(data: string, encrypted: string): Promise<boolean>;
}

declare module "jsonwebtoken" {
  export type SignOptions = { subject?: string; expiresIn?: string | number };
  export function sign(
    payload: object,
    secret: string,
    options?: SignOptions,
  ): string;
  export function verify(
    token: string,
    secret: string,
  ): string | { [key: string]: unknown };
}

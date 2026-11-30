import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginQueryDto {
  @IsEmail({ require_tld: false })
  username!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

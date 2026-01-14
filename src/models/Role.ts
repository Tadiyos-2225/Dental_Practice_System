import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { User } from './User';
import { RoleEnum } from '../enums/Role_Enums';

@Entity()
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id !: string;

  @Column({
    type: 'enum',
    enum: RoleEnum,
    unique: true,
    })
    name!: RoleEnum;



  @OneToMany(() => User, (user) => user.role)
  users!: User[];
}

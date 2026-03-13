import { User } from './User';
import { RoleEnum } from '../enums/Role_Enums';
export declare class Role {
    id: string;
    name: RoleEnum;
    users: User[];
}

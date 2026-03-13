import { Server as SocketIOServer } from "socket.io";
import { Server as HttpServer } from "http";
export declare let io: SocketIOServer;
export declare const initSocketServer: (server: HttpServer) => void;
/**
 * Emit an event to a specific user
 */
export declare const emitToUser: (userId: string, event: string, data: any) => boolean;

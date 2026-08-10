import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as HttpServer } from "http";

export let io: SocketIOServer;

// Map to store userId -> socketId
const userSockets = new Map<string, string>();

export const initSocketServer = (server: HttpServer) => {
    const frontendUrl = process.env.FRONTEND_URL || `http://${process.env.HOSTNAME || 'localhost'}:${process.env.FRONTEND_PORT || 3000}`;
    
    io = new SocketIOServer(server, {
        cors: {
            origin: [frontendUrl, "http://localhost:3000"], // Restrict to frontend URL
            methods: ["GET", "POST", "PUT", "DELETE"],
            credentials: true
        },
    });

    io.on("connection", (socket: Socket) => {
        // When a user connects, they should emit their user ID
        socket.on("register_user", (userId: string) => {
            userSockets.set(userId, socket.id);
            console.log(`Socket: User ${userId} registered with socket ${socket.id}`);
        });

        socket.on("disconnect", () => {
            // Remove from map on disconnect
            for (const [userId, socketId] of userSockets.entries()) {
                if (socketId === socket.id) {
                    userSockets.delete(userId);
                    console.log(`Socket: User ${userId} disconnected`);
                    break;
                }
            }
        });
    });
};

/**
 * Emit an event to a specific user
 */
export const emitToUser = (userId: string, event: string, data: any) => {
    const socketId = userSockets.get(userId);
    if (socketId && io) {
        io.to(socketId).emit(event, data);
        return true;
    }
    return false;
};

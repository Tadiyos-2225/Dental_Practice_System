"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitToUser = exports.initSocketServer = exports.io = void 0;
const socket_io_1 = require("socket.io");
// Map to store userId -> socketId
const userSockets = new Map();
const initSocketServer = (server) => {
    const frontendUrl = process.env.FRONTEND_URL || `http://${process.env.HOSTNAME || 'localhost'}:${process.env.FRONTEND_PORT || 3000}`;
    exports.io = new socket_io_1.Server(server, {
        cors: {
            origin: [frontendUrl, "http://localhost:3000"], // Restrict to frontend URL
            methods: ["GET", "POST", "PUT", "DELETE"],
            credentials: true
        },
    });
    exports.io.on("connection", (socket) => {
        // When a user connects, they should emit their user ID
        socket.on("register_user", (userId) => {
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
exports.initSocketServer = initSocketServer;
/**
 * Emit an event to a specific user
 */
const emitToUser = (userId, event, data) => {
    const socketId = userSockets.get(userId);
    if (socketId && exports.io) {
        exports.io.to(socketId).emit(event, data);
        return true;
    }
    return false;
};
exports.emitToUser = emitToUser;
//# sourceMappingURL=notificationHandler.js.map
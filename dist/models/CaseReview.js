"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CaseComment = exports.CaseReview = void 0;
const typeorm_1 = require("typeorm");
const Patient_1 = require("./Patient");
const User_1 = require("./User");
let CaseReview = class CaseReview {
    id;
    patient;
    sharedBy;
    reason;
    status;
    createdAt;
    comments;
};
exports.CaseReview = CaseReview;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("uuid"),
    __metadata("design:type", String)
], CaseReview.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient),
    __metadata("design:type", Patient_1.Patient)
], CaseReview.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    __metadata("design:type", User_1.User)
], CaseReview.prototype, "sharedBy", void 0);
__decorate([
    (0, typeorm_1.Column)("text"),
    __metadata("design:type", String)
], CaseReview.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: "Open" }),
    __metadata("design:type", String)
], CaseReview.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], CaseReview.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => CaseComment, (comment) => comment.caseReview),
    __metadata("design:type", Array)
], CaseReview.prototype, "comments", void 0);
exports.CaseReview = CaseReview = __decorate([
    (0, typeorm_1.Entity)()
], CaseReview);
let CaseComment = class CaseComment {
    id;
    caseReview;
    author;
    content;
    createdAt;
};
exports.CaseComment = CaseComment;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("uuid"),
    __metadata("design:type", String)
], CaseComment.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => CaseReview, (caseReview) => caseReview.comments),
    __metadata("design:type", CaseReview)
], CaseComment.prototype, "caseReview", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    __metadata("design:type", User_1.User)
], CaseComment.prototype, "author", void 0);
__decorate([
    (0, typeorm_1.Column)("text"),
    __metadata("design:type", String)
], CaseComment.prototype, "content", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], CaseComment.prototype, "createdAt", void 0);
exports.CaseComment = CaseComment = __decorate([
    (0, typeorm_1.Entity)()
], CaseComment);
//# sourceMappingURL=CaseReview.js.map
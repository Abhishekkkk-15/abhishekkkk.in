import mongoose, { Schema, Document } from "mongoose";

export interface IVisitor extends Document {
  visitorHash: string;
  city: string;
  country: string;
  lastPath: string;
  source: string;
  visitCount: number;
  lastVisitedAt: Date;
}

const VisitorSchema = new Schema<IVisitor>(
  {
    visitorHash: { type: String, required: true, unique: true, index: true },
    city: { type: String, default: "Unknown" },
    country: { type: String, default: "" },
    lastPath: { type: String, default: "/" },
    source: { type: String, default: "Direct" },
    visitCount: { type: Number, default: 1 },
    lastVisitedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const Visitor =
  mongoose.models.Visitor || mongoose.model<IVisitor>("Visitor", VisitorSchema);

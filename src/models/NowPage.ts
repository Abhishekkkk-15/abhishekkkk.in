import mongoose, { Schema, Document } from "mongoose";

export interface INowPage extends Document {
  content: string;
  updatedAt: Date;
}

const NowPageSchema = new Schema<INowPage>(
  {
    content: {
      type: String,
      default:
        "<h2>what i&apos;m doing now</h2><p>building autonomous AI systems, refining my portfolio, and exploring systems engineering.</p>",
    },
  },
  { timestamps: true }
);

export const NowPage =
  mongoose.models.NowPage || mongoose.model<INowPage>("NowPage", NowPageSchema);

import mongoose, { Schema, Document } from "mongoose";

export interface IBlogImage extends Document {
  filename: string;
  contentType: string;
  data: Buffer;
  size: number;
  createdAt: Date;
}

const BlogImageSchema = new Schema<IBlogImage>(
  {
    filename: { type: String, required: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

export const BlogImage =
  mongoose.models.BlogImage ||
  mongoose.model<IBlogImage>("BlogImage", BlogImageSchema);

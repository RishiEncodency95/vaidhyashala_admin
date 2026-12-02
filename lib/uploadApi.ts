import { api } from "./api";
import { getMaxImageUploadKB, imageTooLargeMessage } from "./uploadLimit";
import { shrinkImageToFit } from "./imageShrink";

export interface UploadResult {
  url: string;
  publicId: string;
}

export const uploadApi = {
  file: async (file: File, folder = "moksha-sewa/avatars") => {
    let upload = file;
    // A photo over the "max image upload size" setting is made smaller here instead of being
    // refused, so large banner and product pictures still go up to Cloudinary
    if (file.type.startsWith("image/")) {
      const maxKB = await getMaxImageUploadKB();
      const fileKB = file.size / 1024;
      if (fileKB > maxKB) {
        const smaller = await shrinkImageToFit(file, maxKB);
        if (!smaller) throw new Error(imageTooLargeMessage(fileKB, maxKB));
        upload = smaller;
      }
    }
    const formData = new FormData();
    formData.append("file", upload);
    return api.postForm<UploadResult>(`/uploads?folder=${encodeURIComponent(folder)}`, formData, { timeoutMs: 60_000 });
  },
};

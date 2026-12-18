import { api } from "./api";
import { getMaxImageUploadKB, imageTooLargeMessage } from "./uploadLimit";
import { shrinkImageToFit } from "./imageShrink";

export interface UploadResult {
  url: string;
  publicId: string;
}

const uploadFile = async (file: File, endpoint: string) => {
  let upload = file;
  // Shrink large photos to the site's upload limit before sending them.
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
  return api.postForm<UploadResult>(endpoint, formData, { timeoutMs: 60_000 });
};

export const uploadApi = {
  file: (file: File, folder = "moksha-sewa/avatars") => uploadFile(file, `/uploads?folder=${encodeURIComponent(folder)}`),
  productImage: (file: File) => uploadFile(file, "/cms/products/media"),
};

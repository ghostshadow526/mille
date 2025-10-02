// ImageKit configuration
export const imagekitConfig = {
  publicKey: "public_your_key_here", // You'll need to provide the public key from ImageKit dashboard
  privateKey: "private_74kTNEdkEezqE+6vaVgE8wM2o98=",
  urlEndpoint: "https://ik.imagekit.io/millenium", // Update with your actual ImageKit endpoint
  uploadEndpoint: "https://upload.imagekit.io/api/v1/files/upload"
};

// Helper function to generate ImageKit URL
export const getImageKitUrl = (path: string, transformations?: string): string => {
  const baseUrl = imagekitConfig.urlEndpoint;
  const transformationQuery = transformations ? `tr=${transformations}` : '';
  
  if (path.startsWith('http')) {
    return path; // Return original URL if it's already a full URL
  }
  
  const separator = transformationQuery ? '?' : '';
  return `${baseUrl}/${path}${separator}${transformationQuery}`;
};

// Common transformations for student profile images
export const profileImageTransforms = {
  thumbnail: 'w-150,h-150,c-face,fo-face,r-max',
  small: 'w-80,h-80,c-face,fo-face,r-max',
  medium: 'w-200,h-200,c-face,fo-face,r-max',
  large: 'w-400,h-400,c-face,fo-face,r-max'
};

// Generate student profile image URL
export const getStudentImageUrl = (studentId: string, size: keyof typeof profileImageTransforms = 'medium'): string => {
  const imagePath = `students/${studentId}/profile.jpg`;
  return getImageKitUrl(imagePath, profileImageTransforms[size]);
};

// Generate fallback avatar URL
export const getFallbackAvatar = (name: string): string => {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=3b82f6&color=ffffff&size=200&rounded=true`;
};

// Upload image to ImageKit
export const uploadToImageKit = async (file: File, studentId: string): Promise<{url: string, fileId: string}> => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', `${studentId}_profile.jpg`);
    formData.append('folder', `/students/${studentId}`);
    formData.append('useUniqueFileName', 'false');
    
    // Note: In a production app, you should implement server-side authentication
    // For now, this is a placeholder for the upload functionality
    const response = await fetch(imagekitConfig.uploadEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(imagekitConfig.privateKey + ':')}`,
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`ImageKit upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    return {
      url: result.url,
      fileId: result.fileId
    };
  } catch (error) {
    console.error('Error uploading to ImageKit:', error);
    // Return a fallback URL if upload fails
    throw new Error('Failed to upload image to ImageKit');
  }
};

// Check if ImageKit URL exists
export const checkImageExists = async (url: string): Promise<boolean> => {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
};
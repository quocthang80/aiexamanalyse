import { Question } from '../types';

declare const gapi: any;
declare namespace google {
  namespace accounts {
    namespace oauth2 {
      interface TokenResponse {
        access_token: string;
        expires_in: number;
        scope: string;
        token_type: string;
        error?: string;
        error_description?: string;
        error_uri?: string;
      }
      interface TokenClient {
        requestAccessToken: (overrideConfig?: { prompt: string }) => void;
        callback: (response: TokenResponse) => void;
      }
      function initTokenClient(config: {
        client_id: string;
        scope: string;
        callback: (response: TokenResponse | { error: string }) => void;
      }): TokenClient;
    }
  }
}

const CLIENT_ID = 'YOUR_CLIENT_ID_HERE'; 

const DISCOVERY_DOCS = ["https://www.googleapis.com/discovery/v1/apis/drive/v3/rest"];
const SCOPES = 'https://www.googleapis.com/auth/drive.file';
const APP_FOLDER_NAME = 'AI Exam Analysis Results';

let tokenClient: google.accounts.oauth2.TokenClient | null = null;
let gapiInited = false;
let gisInited = false;

export function initGoogleClient(callback: () => void): void {
  const script = document.createElement('script');
  script.src = 'https://apis.google.com/js/api.js';
  script.async = true;
  script.defer = true;
  script.onload = () => gapi.load('client', () => initializeGapiClient(callback));
  document.body.appendChild(script);

  const script2 = document.createElement('script');
  script2.src = 'https://accounts.google.com/gsi/client';
  script2.async = true;
  script2.defer = true;
  script2.onload = () => initializeGisClient(callback);
  document.body.appendChild(script2);
}

async function initializeGapiClient(callback: () => void) {
  await gapi.client.init({
    apiKey: process.env.API_KEY,
    discoveryDocs: DISCOVERY_DOCS,
  });
  gapiInited = true;
  if (gisInited) callback();
}

function initializeGisClient(callback: () => void) {
    if(CLIENT_ID === 'YOUR_CLIENT_ID_HERE') {
        console.warn("Google Drive integration requires a valid Client ID.");
        return;
    }
    tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: () => {}, 
    });
    gisInited = true;
    if (gapiInited) callback();
}

function getAccessToken(): Promise<google.accounts.oauth2.TokenResponse> {
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      return reject(new Error("Google Identity Services client not initialized."));
    }
    const oldCallback = tokenClient.callback;
    tokenClient.callback = (resp: any) => {
      tokenClient.callback = oldCallback;
      if (resp.error) return reject(resp);
      gapi.client.setToken(resp);
      resolve(resp);
    };

    if (gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({prompt: 'consent'});
    } else {
      tokenClient.requestAccessToken({prompt: ''});
    }
  });
}

/**
 * Finds or creates a dedicated folder for the application in Google Drive.
 * @returns The ID of the application folder.
 */
async function getOrCreateAppFolder(): Promise<string> {
  // Search for the folder first
  const response = await gapi.client.drive.files.list({
    q: `mimeType='application/vnd.google-apps.folder' and name='${APP_FOLDER_NAME}' and trashed=false`,
    fields: 'files(id, name)',
    spaces: 'drive',
  });

  if (response.result.files && response.result.files.length > 0) {
    // Folder exists, return its ID
    return response.result.files[0].id;
  } else {
    // Folder doesn't exist, create it
    const folderMetadata = {
      name: APP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    };
    const folderRequest = await gapi.client.drive.files.create({
      resource: folderMetadata,
      fields: 'id',
    });
    return folderRequest.result.id;
  }
}


/**
 * Helper function to upload a file to a specific folder in Google Drive.
 * Uses FormData and the Fetch API for a cleaner implementation.
 */
async function uploadFileToFolder(folderId: string, fileName: string, mimeType: string, fileContent: Blob) {
    const metadata = {
        name: fileName,
        parents: [folderId]
    };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', fileContent);
  
    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: new Headers({ 'Authorization': 'Bearer ' + gapi.client.getToken().access_token }),
        body: form
    });

    if (!response.ok) {
        const errorBody = await response.json();
        console.error("Google Drive Upload Error:", errorBody);
        throw new Error(`Failed to upload file "${fileName}". Check console for details.`);
    }
}

/**
 * Creates a folder in Google Drive and uploads the analysis JSON and the original PDF.
 */
export async function saveAnalysisToDrive(questions: Question[], pdfFile: File | null): Promise<string> {
   if (CLIENT_ID === 'YOUR_CLIENT_ID_HERE') {
    throw new Error("Vui lòng cấu hình Google Client ID để sử dụng tính năng này.");
  }

  if (!tokenClient) {
    throw new Error("Client Google chưa sẵn sàng.");
  }
  
  await getAccessToken();

  const appFolderId = await getOrCreateAppFolder();

  const subject = questions[0]?.mon_hoc?.replace(/ /g, '_') || 'General';
  const timestamp = new Date().toISOString().split('T')[0];
  const folderName = `DeThi_${subject}_${timestamp}`;

  // 1. Create a new sub-folder inside the app folder
  const folderMetadata = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [appFolderId]
  };
  const folderRequest = await gapi.client.drive.files.create({
      resource: folderMetadata,
      fields: 'id'
  });
  const folderId = folderRequest.result.id;
  if (!folderId) {
      throw new Error("Không thể tạo thư mục trên Google Drive.");
  }

  // 2. Upload the JSON analysis file (now includes solutions)
  const jsonContent = JSON.stringify(questions, null, 2);
  const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
  await uploadFileToFolder(folderId, 'analysis_and_solutions.json', 'application/json', jsonBlob);

  // 3. Upload the original PDF file if it exists
  if (pdfFile) {
    await uploadFileToFolder(folderId, pdfFile.name, pdfFile.type, pdfFile);
  }

  return `Lưu thành công vào thư mục "${folderName}" trong thư mục "${APP_FOLDER_NAME}" trên Google Drive.`;
}
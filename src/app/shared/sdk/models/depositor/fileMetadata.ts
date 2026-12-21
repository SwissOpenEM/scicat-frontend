/**
 * OpenEm Depositor API
 *
 * Rest API for communication between SciCat frontend and depositor backend. Backend service enables deposition of datasets to OneDep API.
 *
 * NOTE: Not part of the OpenAPI spec components; describes the JSON-encoded
 * `fileMetadata` multipart field of `/onedep/{depID}/file`.
 */
import { OneDepType } from './oneDepType';


/**
 * Content of the JSON-encoded `fileMetadata` form field of OneDepController_UploadFile. 
 */
export interface FileMetadata { 
    name: string;
    type: OneDepType;
    contour?: number;
    details?: string;
}
export namespace FileMetadata {
}



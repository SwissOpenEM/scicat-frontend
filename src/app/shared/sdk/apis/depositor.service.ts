import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders, HttpResponse } from "@angular/common/http";
import { Observable } from "rxjs";
import { AppConfigService } from "app-config.service";
import {
  CreatedDeposition,
  DepositionResponse,
  FileMetadata,
  FileResponse,
  RequestCreate,
} from "../models/depositor/models";

export const DEPOSITOR_API_ENDPOINTS_V1 = {
  EMPIAR: {
    SCHEMA: "empiar/schema",
  },
  ONEDEP: {
    DEPOSITION: "onedep",
    FILE: (depID: string) => `onedep/${encodeURIComponent(depID)}/file`,
    METADATA: (depID: string) => `onedep/${encodeURIComponent(depID)}/metadata`,
    PDB: (depID: string) => `onedep/${encodeURIComponent(depID)}/pdb`,
    PROCESS: (depID: string) => `onedep/${encodeURIComponent(depID)}/process`,
  },
  OTHER: {
    PDB: "pdb",
    METADATA: "metadata",
    VERSION: "version",
  },
};

export type ScientificMetadata = string | object;

@Injectable({
  providedIn: "root",
})
export class Depositor {
  constructor(
    private http: HttpClient,
    public appConfigService: AppConfigService,
  ) {}

  private getBaseUrl(): string {
    const { depositorComponent } = this.appConfigService.getConfig();
    const endpoint = depositorComponent?.depositorEndpoint ?? "";
    return endpoint.trim().replace(/\/+$/, "");
  }

  private url(path: string): string {
    return `${this.getBaseUrl()}/${path}`;
  }

  private getJsonRequestOptions() {
    return {
      withCredentials: true,
      headers: new HttpHeaders({
        "Content-Type": "application/json; charset=utf-8",
      }),
    };
  }

  // No Content-Type header: the browser sets the multipart boundary itself.
  private getFormRequestOptions() {
    return { withCredentials: true };
  }

  private stringify(value: ScientificMetadata): string {
    return typeof value === "string" ? value : JSON.stringify(value);
  }

  getVersion(): Observable<string> {
    return this.http.get<string>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.OTHER.VERSION),
      this.getJsonRequestOptions(),
    );
  }

  /** Returns the base64 encoded EMPIAR schema. */
  getEmpiarSchema(): Observable<string> {
    return this.http.get<string>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.EMPIAR.SCHEMA),
      this.getJsonRequestOptions(),
    );
  }

  createOneDepDeposition(
    payload: RequestCreate,
  ): Observable<DepositionResponse> {
    return this.http.post<DepositionResponse>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.ONEDEP.DEPOSITION),
      payload,
      this.getJsonRequestOptions(),
    );
  }

  uploadFile(
    depID: string,
    file: Blob,
    fileMetadata: FileMetadata,
    jwtToken: string,
  ): Observable<FileResponse> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileMetadata", JSON.stringify(fileMetadata));
    formData.append("jwtToken", jwtToken);

    return this.http.post<FileResponse>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.ONEDEP.FILE(depID)),
      formData,
      this.getFormRequestOptions(),
    );
  }

  addMetadata(
    depID: string,
    jwtToken: string,
    scientificMetadata: ScientificMetadata,
  ): Observable<FileResponse> {
    const formData = new FormData();
    formData.append("jwtToken", jwtToken);
    formData.append("scientificMetadata", this.stringify(scientificMetadata));

    return this.http.post<FileResponse>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.ONEDEP.METADATA(depID)),
      formData,
      this.getFormRequestOptions(),
    );
  }

  addCoordinates(
    depID: string,
    jwtToken: string,
    file: Blob,
    scientificMetadata: ScientificMetadata,
  ): Observable<FileResponse> {
    const formData = new FormData();
    formData.append("jwtToken", jwtToken);
    formData.append("file", file);
    formData.append("scientificMetadata", this.stringify(scientificMetadata));

    return this.http.post<FileResponse>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.ONEDEP.PDB(depID)),
      formData,
      this.getFormRequestOptions(),
    );
  }

  processDeposition(
    depID: string,
    jwtToken: string,
  ): Observable<CreatedDeposition> {
    const formData = new FormData();
    formData.append("jwtToken", jwtToken);

    return this.http.post<CreatedDeposition>(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.ONEDEP.PROCESS(depID)),
      formData,
      this.getFormRequestOptions(),
    );
  }

  /**
   * Returns the generated CIF file; the full response is exposed so callers
   * can read the filename from the Content-Disposition header.
   */
  downloadCoordinatesWithMetadata(
    file: Blob,
    scientificMetadata: ScientificMetadata,
  ): Observable<HttpResponse<Blob>> {
    const formData = new FormData();
    formData.append("scientificMetadata", this.stringify(scientificMetadata));
    formData.append("file", file);

    return this.http.post(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.OTHER.PDB),
      formData,
      {
        ...this.getFormRequestOptions(),
        observe: "response",
        responseType: "blob",
      },
    );
  }

  downloadMetadata(scientificMetadata: object): Observable<HttpResponse<Blob>> {
    return this.http.post(
      this.url(DEPOSITOR_API_ENDPOINTS_V1.OTHER.METADATA),
      scientificMetadata,
      {
        ...this.getJsonRequestOptions(),
        observe: "response",
        responseType: "blob",
      },
    );
  }
}

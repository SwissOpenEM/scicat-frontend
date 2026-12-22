import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { AppConfigService } from "app-config.service";
import { Depositor } from "./depositor.service";
import { OneDepType, RequestCreate } from "../models/depositor/models";

describe("Depositor", () => {
  const baseUrl = "http://depositor.localhost";
  let service: Depositor;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AppConfigService,
          useValue: {
            getConfig: () => ({
              depositorComponent: { depositorEndpoint: ` ${baseUrl}/ ` },
            }),
          },
        },
      ],
    });
    service = TestBed.inject(Depositor);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("should GET the version from the configured endpoint with credentials", () => {
    service.getVersion().subscribe((v) => expect(v).toBe("1.0.0"));

    const req = httpMock.expectOne(`${baseUrl}/version`);
    expect(req.request.method).toBe("GET");
    expect(req.request.withCredentials).toBeTrue();
    req.flush("1.0.0");
  });

  it("should POST a JSON body to create a OneDep deposition", () => {
    const payload: RequestCreate = {
      email: "a@b.c",
      jwtToken: "jwt",
      method: RequestCreate.MethodEnum.Single,
      orcidIds: ["0000-0000-0000-0000"],
    };
    service
      .createOneDepDeposition(payload)
      .subscribe((r) => expect(r.id).toBe("D_1"));

    const req = httpMock.expectOne(`${baseUrl}/onedep`);
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual(payload);
    req.flush({ id: "D_1" });
  });

  it("should upload a file as multipart form data with JSON fileMetadata", () => {
    const file = new Blob(["data"]);
    service
      .uploadFile(
        "D/1",
        file,
        { name: "map.mrc", type: OneDepType.VO_MAP, contour: 0.5 },
        "jwt",
      )
      .subscribe();

    const req = httpMock.expectOne(`${baseUrl}/onedep/D%2F1/file`);
    const body = req.request.body as FormData;
    expect(body instanceof FormData).toBeTrue();
    expect(req.request.headers.has("Content-Type")).toBeFalse();
    expect(body.get("jwtToken")).toBe("jwt");
    expect(JSON.parse(body.get("fileMetadata") as string)).toEqual({
      name: "map.mrc",
      type: "vo-map",
      contour: 0.5,
    });
    req.flush({ id: 1 });
  });

  it("should stringify object scientific metadata for addMetadata", () => {
    service.addMetadata("D_1", "jwt", { a: 1 }).subscribe();

    const req = httpMock.expectOne(`${baseUrl}/onedep/D_1/metadata`);
    expect((req.request.body as FormData).get("scientificMetadata")).toBe(
      '{"a":1}',
    );
    req.flush({});
  });

  it("should request the metadata download as a blob with the full response", () => {
    service.downloadMetadata({ a: 1 }).subscribe((res) => {
      expect(res.headers.get("Content-Disposition")).toBe(
        "attachment; filename=meta.json",
      );
      expect(res.body instanceof Blob).toBeTrue();
    });

    const req = httpMock.expectOne(`${baseUrl}/metadata`);
    expect(req.request.responseType).toBe("blob");
    req.flush(new Blob(["{}"]), {
      headers: { "Content-Disposition": "attachment; filename=meta.json" },
    });
  });
});

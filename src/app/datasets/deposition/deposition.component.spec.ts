import { CommonModule } from "@angular/common";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { MatCardModule } from "@angular/material/card";
import { provideRouter, Router, RouterOutlet } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { MockStore, provideMockStore } from "@ngrx/store/testing";
import { AppConfigService } from "app-config.service";
import { DatasetDetailsDashboardRoutingModule } from "app-routing/lazy/dataset-details-dashboard-routing/dataset-details-dashboard.routing.module";
import { ErrorPageModule } from "shared/modules/error-page/error-page.module";
import { selectCurrentDataset } from "state-management/selectors/datasets.selectors";
import {
  selectIsAdmin,
  selectIsLoggedIn,
  selectUserAccessGroups,
} from "state-management/selectors/user.selectors";
import { DepositionComponent } from "./deposition.component";

@Component({
  imports: [RouterOutlet],
  template: "<router-outlet />",
})
class DatasetRouteComponent {}

@Component({ template: "Not found" })
class NotFoundComponent {}

describe("DepositionComponent", () => {
  const depositionUrl = "/datasets/dataset-id/deposition";
  const dataset = { pid: "dataset-id", ownerGroup: "owners" };
  let config: {
    datasetDepositionEnabled?: boolean;
    datasetDepositionEndpoint?: string;
  };
  let store: MockStore;

  beforeEach(() => {
    config = {};
    TestBed.configureTestingModule({
      declarations: [DepositionComponent],
      imports: [CommonModule, MatCardModule, ErrorPageModule],
      providers: [
        provideRouter([
          {
            path: "datasets/:id",
            component: DatasetRouteComponent,
            loadChildren: () => DatasetDetailsDashboardRoutingModule,
          },
          { path: "404", component: NotFoundComponent },
        ]),
        { provide: AppConfigService, useValue: { getConfig: () => config } },
        provideMockStore({
          selectors: [
            { selector: selectCurrentDataset, value: dataset },
            { selector: selectUserAccessGroups, value: ["owners"] },
            { selector: selectIsAdmin, value: false },
            { selector: selectIsLoggedIn, value: true },
          ],
        }),
      ],
    });
    store = TestBed.inject(MockStore);
  });

  it("blocks direct navigation when the feature flag is unset", async () => {
    config.datasetDepositionEndpoint = "/depositions";
    const harness = await RouterTestingHarness.create(depositionUrl);
    expect(TestBed.inject(Router).url).toMatch(/^\/404\?/);
    expect(harness.routeNativeElement.textContent).toContain("Not found");
  });

  for (const endpoint of [undefined, "", "   "]) {
    it(`blocks direct navigation with endpoint ${JSON.stringify(endpoint)}`, async () => {
      config.datasetDepositionEnabled = true;
      config.datasetDepositionEndpoint = endpoint;
      const harness = await RouterTestingHarness.create(depositionUrl);
      expect(harness.routeNativeElement.textContent).toContain("Not found");
    });
  }

  it("shows only the current route's dataset to an owner-group member", async () => {
    config.datasetDepositionEnabled = true;
    config.datasetDepositionEndpoint = "/depositions";
    const harness = await RouterTestingHarness.create(depositionUrl);
    expect(harness.routeNativeElement.textContent).toContain(
      "Dataset PID: dataset-id",
    );

    await harness.navigateByUrl("/datasets/next-dataset/deposition");
    expect(harness.routeNativeElement.textContent).not.toContain(
      "Dataset PID:",
    );

    store.overrideSelector(selectCurrentDataset, {
      ...dataset,
      pid: "next-dataset",
    });
    store.refreshState();
    harness.detectChanges();
    expect(harness.routeNativeElement.textContent).toContain(
      "Dataset PID: next-dataset",
    );
  });

  it("denies non-members and signed-out users but allows signed-in admins", async () => {
    config.datasetDepositionEnabled = true;
    config.datasetDepositionEndpoint = "/depositions";
    store.overrideSelector(selectUserAccessGroups, []);
    const harness = await RouterTestingHarness.create(depositionUrl);
    expect(harness.routeNativeElement.textContent).toContain(
      "Deposition unavailable",
    );
    expect(harness.routeNativeElement.textContent).not.toContain(
      "Dataset PID:",
    );

    store.overrideSelector(selectIsAdmin, true);
    store.refreshState();
    harness.detectChanges();
    expect(harness.routeNativeElement.textContent).toContain(
      "Deposition unavailable",
    );
    expect(harness.routeNativeElement.textContent).not.toContain(
      "Dataset PID:",
    );

    store.overrideSelector(selectIsLoggedIn, false);
    store.refreshState();
    harness.detectChanges();
    expect(harness.routeNativeElement.textContent).not.toContain(
      "Dataset PID:",
    );
  });
});

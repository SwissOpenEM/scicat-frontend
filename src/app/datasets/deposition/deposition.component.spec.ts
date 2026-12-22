import { HarnessLoader } from "@angular/cdk/testing";
import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { CommonModule } from "@angular/common";
import { HttpResponse, provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatButtonHarness } from "@angular/material/button/testing";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatCheckboxHarness } from "@angular/material/checkbox/testing";
import { MatDialogModule } from "@angular/material/dialog";
import { MatDialogHarness } from "@angular/material/dialog/testing";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatInputHarness } from "@angular/material/input/testing";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatProgressSpinnerHarness } from "@angular/material/progress-spinner/testing";
import { MatStepperModule } from "@angular/material/stepper";
import {
  MatStepperHarness,
  StepperOrientation,
} from "@angular/material/stepper/testing";
import { provideRouter, Router, RouterOutlet } from "@angular/router";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { RouterTestingHarness } from "@angular/router/testing";
import { MockStore, provideMockStore } from "@ngrx/store/testing";
import { AppConfigInterface, AppConfigService } from "app-config.service";
import { DatasetDetailsDashboardRoutingModule } from "app-routing/lazy/dataset-details-dashboard-routing/dataset-details-dashboard.routing.module";
import { ErrorPageModule } from "shared/modules/error-page/error-page.module";
import { Depositor } from "shared/sdk/apis/depositor.service";
import { Subject } from "rxjs";
import { selectCurrentDataset } from "state-management/selectors/datasets.selectors";
import {
  selectIsAdmin,
  selectIsLoggedIn,
  selectUserAccessGroups,
} from "state-management/selectors/user.selectors";
import { DepositionDialogHeaderComponent } from "./deposition-dialog-header.component";
import { DepositionComponent } from "./deposition.component";
import { EmpiarWorkflowComponent } from "./empiar/empiar-workflow.component";
import { OnedepWorkflowComponent } from "./onedep/onedep-workflow.component";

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
  const enabledDepositorConfig = {
    depositorEnabled: true,
    depositorEndpoint: "/depositions",
  };
  let config: Pick<AppConfigInterface, "depositorComponent">;
  let store: MockStore;

  const chooser = MatButtonHarness.with({ text: "OneDep" });

  async function startWorkflow(loader: HarnessLoader, text: string) {
    await (await loader.getHarness(MatButtonHarness.with({ text }))).click();
    const dialog = await loader.getHarness(MatDialogHarness);
    expect(await dialog.getTitleText()).toBe(`${text} workflow`);
    return dialog;
  }

  async function stepLabels(dialog: MatDialogHarness) {
    const steps = await (await dialog.getHarness(MatStepperHarness)).getSteps();
    return Promise.all(steps.map((step) => step.getLabel()));
  }

  async function selectedStep(dialog: MatDialogHarness) {
    const stepper = await dialog.getHarness(MatStepperHarness);
    const [step] = await stepper.getSteps({ selected: true });
    return step.getLabel();
  }

  async function clickAction(dialog: MatDialogHarness, text: string) {
    await (await dialog.getHarness(MatButtonHarness.with({ text }))).click();
  }

  beforeEach(() => {
    config = {};
    TestBed.configureTestingModule({
      declarations: [
        DepositionComponent,
        DepositionDialogHeaderComponent,
        EmpiarWorkflowComponent,
        OnedepWorkflowComponent,
      ],
      imports: [
        CommonModule,
        ReactiveFormsModule,
        MatButtonModule,
        MatCardModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        NoopAnimationsModule,
        MatStepperModule,
        ErrorPageModule,
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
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
    config.depositorComponent = {
      depositorEndpoint: "/depositions",
    };
    const harness = await RouterTestingHarness.create(depositionUrl);
    expect(TestBed.inject(Router).url).toMatch(/^\/404\?/);
    expect(harness.routeNativeElement.textContent).toContain("Not found");
  });

  for (const endpoint of [undefined, "", "   "]) {
    it(`blocks direct navigation with endpoint ${JSON.stringify(endpoint)}`, async () => {
      config.depositorComponent = {
        depositorEnabled: true,
        depositorEndpoint: endpoint,
      };
      const harness = await RouterTestingHarness.create(depositionUrl);
      expect(harness.routeNativeElement.textContent).toContain("Not found");
    });
  }

  it("opens the EMPIAR workflow in a popup with download and progress steps", async () => {
    config.depositorComponent = enabledDepositorConfig;
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.documentRootLoader(
      harness.fixture,
    );
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();

    const dialog = await startWorkflow(loader, "EMPIAR");
    expect(await stepLabels(dialog)).toEqual([
      "Download metadata file",
      "Downloading",
    ]);
    expect(
      await (await dialog.getHarness(MatStepperHarness)).getOrientation(),
    ).toBe(StepperOrientation.HORIZONTAL);
    const download = await dialog.getHarness(
      MatButtonHarness.with({ text: "Download metadata file" }),
    );
    expect(await download.isDisabled()).toBeTrue();
    expect(await dialog.getText()).toContain(
      "No metadata available to download",
    );
    const metadata = { resolution: { value: 3, unit: "Å" } };
    store.overrideSelector(selectCurrentDataset, {
      ...dataset,
      scientificMetadata: metadata,
    } as typeof dataset);
    store.refreshState();
    harness.fixture.detectChanges();
    expect(await dialog.getText()).toContain(
      "Metadata is available for download",
    );
    expect(await download.isDisabled()).toBeFalse();
    const download$ = new Subject<HttpResponse<Blob>>();
    const depositor = TestBed.inject(Depositor);
    spyOn(depositor, "downloadMetadata").and.returnValue(download$);
    await download.click();
    expect(depositor.downloadMetadata).toHaveBeenCalledWith(metadata);

    const closeIcon = MatButtonHarness.with({
      selector: '[aria-label="Close"]',
    });
    expect(await selectedStep(dialog)).toBe("Downloading");
    expect(await dialog.hasHarness(MatProgressSpinnerHarness)).toBeTrue();
    expect(await dialog.getAllHarnesses(MatButtonHarness)).toEqual([]);
    expect(await dialog.hasHarness(closeIcon)).toBeFalse();

    download$.complete();
    expect(await dialog.hasHarness(MatProgressSpinnerHarness)).toBeFalse();
    expect(await dialog.getText()).toContain("Metadata file downloaded");
    expect(
      await dialog.hasHarness(MatButtonHarness.with({ text: "Cancel" })),
    ).toBeFalse();
    expect(
      await dialog.hasHarness(MatButtonHarness.with({ text: "Back" })),
    ).toBeFalse();

    await clickAction(dialog, "Close");
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();
    expect(await loader.hasHarness(chooser)).toBeTrue();
  });

  it("opens the OneDep steps in a popup with local drafts and disabled external actions", async () => {
    config.depositorComponent = enabledDepositorConfig;
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.documentRootLoader(
      harness.fixture,
    );
    const keyField = MatInputHarness.with({ selector: '[name="OneDep-Key"]' });

    const dialog = await startWorkflow(loader, "OneDep");
    expect(await stepLabels(dialog)).toEqual([
      "Log in to OneDep",
      "Choose files and add metadata",
      "Upload",
    ]);
    expect(await selectedStep(dialog)).toBe("Log in to OneDep");
    const loginButton = await dialog.getHarness(
      MatButtonHarness.with({ text: "Log in to OneDep" }),
    );
    expect(await loginButton.isDisabled()).toBeTrue();
    const key = await dialog.getHarness(keyField);
    expect(await key.getType()).toBe("password");
    await key.setValue("example-token");

    await clickAction(dialog, "Next");
    expect(await selectedStep(dialog)).toBe("Choose files and add metadata");
    const [map, model] = await dialog.getAllHarnesses(MatCheckboxHarness);
    await map.check();
    await (
      await dialog.getHarness(MatInputHarness)
    ).setValue("Example map metadata");
    await model.check();
    const [, modelMetadata] = await dialog.getAllHarnesses(MatInputHarness);
    expect(await modelMetadata.getValue()).toBe("");

    await clickAction(dialog, "Next");
    expect(await selectedStep(dialog)).toBe("Upload");
    const uploadButton = await dialog.getHarness(
      MatButtonHarness.with({ text: "Upload" }),
    );
    expect(await uploadButton.isDisabled()).toBeTrue();

    await clickAction(dialog, "Back");
    expect(await selectedStep(dialog)).toBe("Choose files and add metadata");
    const [mapMetadata] = await dialog.getAllHarnesses(MatInputHarness);
    expect(await mapMetadata.getValue()).toBe("Example map metadata");

    await clickAction(dialog, "Back");
    expect(await selectedStep(dialog)).toBe("Log in to OneDep");
    expect(await (await dialog.getHarness(keyField)).getValue()).toBe(
      "example-token",
    );
    await (
      await dialog.getHarness(
        MatButtonHarness.with({ selector: '[aria-label="Close"]' }),
      )
    ).click();
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();
    expect(await loader.hasHarness(chooser)).toBeTrue();

    const restarted = await startWorkflow(loader, "OneDep");
    expect(await selectedStep(restarted)).toBe("Log in to OneDep");
    expect(await (await restarted.getHarness(keyField)).getValue()).toBe("");
    await clickAction(restarted, "Next");
    const [restartedMap] = await restarted.getAllHarnesses(MatCheckboxHarness);
    expect(await restartedMap.isChecked()).toBeFalse();
  });

  it("shows only the current route's dataset to an owner-group member", async () => {
    config.depositorComponent = enabledDepositorConfig;
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.documentRootLoader(
      harness.fixture,
    );
    await startWorkflow(loader, "OneDep");

    await harness.navigateByUrl("/datasets/next-dataset/deposition");
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();
    expect(await loader.hasHarness(chooser)).toBeFalse();

    store.overrideSelector(selectCurrentDataset, {
      ...dataset,
      pid: "next-dataset",
    });
    store.refreshState();
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();
    expect(await loader.hasHarness(chooser)).toBeTrue();

    await startWorkflow(loader, "EMPIAR");
    store.overrideSelector(selectIsLoggedIn, false);
    store.refreshState();
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();

    store.overrideSelector(selectIsLoggedIn, true);
    store.refreshState();
    expect(await loader.hasHarness(MatDialogHarness)).toBeFalse();
    expect(await loader.hasHarness(chooser)).toBeTrue();
  });

  it("denies non-members and signed-out users but allows signed-in admins", async () => {
    config.depositorComponent = enabledDepositorConfig;
    store.overrideSelector(selectUserAccessGroups, []);
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.documentRootLoader(
      harness.fixture,
    );
    expect(harness.routeNativeElement.textContent).toContain(
      "Deposition unavailable",
    );
    expect(await loader.hasHarness(chooser)).toBeFalse();

    store.overrideSelector(selectIsAdmin, true);
    store.refreshState();
    harness.detectChanges();
    expect(harness.routeNativeElement.textContent).toContain(
      "Deposition unavailable",
    );
    expect(await loader.hasHarness(chooser)).toBeFalse();

    store.overrideSelector(selectIsLoggedIn, false);
    store.refreshState();
    expect(await loader.hasHarness(chooser)).toBeFalse();
  });
});

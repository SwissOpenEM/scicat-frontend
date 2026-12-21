import { HarnessLoader } from "@angular/cdk/testing";
import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { CommonModule } from "@angular/common";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatButtonHarness } from "@angular/material/button/testing";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatCheckboxHarness } from "@angular/material/checkbox/testing";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatInputHarness } from "@angular/material/input/testing";
import { MatRadioModule } from "@angular/material/radio";
import { MatRadioGroupHarness } from "@angular/material/radio/testing";
import { MatStepperModule } from "@angular/material/stepper";
import {
  MatStepperHarness,
  MatStepperNextHarness,
  MatStepperPreviousHarness,
  StepperOrientation,
} from "@angular/material/stepper/testing";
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
  let config: {
    datasetDepositionEnabled?: boolean;
    datasetDepositionEndpoint?: string;
  };
  let store: MockStore;

  async function startWorkflow(loader: HarnessLoader, label: string) {
    const choices = await loader.getHarness(MatRadioGroupHarness);
    await choices.checkRadioButton({ label });
    const start = await loader.getHarness(
      MatButtonHarness.with({ text: "Start workflow" }),
    );
    await start.click();
    return loader.getHarness(MatStepperHarness);
  }

  beforeEach(() => {
    config = {};
    TestBed.configureTestingModule({
      declarations: [
        DepositionComponent,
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
        MatInputModule,
        MatRadioModule,
        MatStepperModule,
        ErrorPageModule,
      ],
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

  it("requires a workflow choice and previews only the EMPIAR download step", async () => {
    config.datasetDepositionEnabled = true;
    config.datasetDepositionEndpoint = "/depositions";
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);

    const start = await loader.getHarness(
      MatButtonHarness.with({ text: "Start workflow" }),
    );
    expect(await start.isDisabled()).toBeTrue();
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();

    const stepper = await startWorkflow(loader, "EMPIAR");
    const steps = await stepper.getSteps();
    expect(await Promise.all(steps.map((step) => step.getLabel()))).toEqual([
      "Download metadata file",
    ]);
    expect(await stepper.getOrientation()).toBe(StepperOrientation.HORIZONTAL);
    const download = await steps[0].getHarness(
      MatButtonHarness.with({ text: "Download metadata file" }),
    );
    expect(await download.isDisabled()).toBeTrue();

    await (
      await steps[0].getHarness(MatButtonHarness.with({ text: "Back" }))
    ).click();
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeTrue();
  });

  it("previews the OneDep steps with local drafts and disabled external actions", async () => {
    config.datasetDepositionEnabled = true;
    config.datasetDepositionEndpoint = "/depositions";
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);

    const stepper = await startWorkflow(loader, "OneDep");
    const steps = await stepper.getSteps();
    expect(await Promise.all(steps.map((step) => step.getLabel()))).toEqual([
      "Log in to OneDep",
      "Choose files and add metadata",
      "Upload",
    ]);

    const [login, files, upload] = steps;
    const loginButton = await login.getHarness(
      MatButtonHarness.with({ text: "Log in to OneDep" }),
    );
    expect(await login.isSelected()).toBeTrue();
    expect(await loginButton.isDisabled()).toBeTrue();
    const keyField = MatInputHarness.with({ selector: '[name="OneDep-Key"]' });
    const key = await login.getHarness(keyField);
    expect(await key.getType()).toBe("password");
    await key.setValue("example-token");
    expect(await key.getValue()).toBe("example-token");
    await (await login.getHarness(MatStepperNextHarness)).click();
    expect(await files.isSelected()).toBeTrue();

    const [map, model] = await files.getAllHarnesses(MatCheckboxHarness);
    await map.check();
    const mapMetadata = await files.getHarness(MatInputHarness);
    await mapMetadata.setValue("Example map metadata");
    await model.check();
    const [, modelMetadata] = await files.getAllHarnesses(MatInputHarness);
    expect(await modelMetadata.getValue()).toBe("");

    await (await files.getHarness(MatStepperNextHarness)).click();
    expect(await upload.isSelected()).toBeTrue();
    const uploadButton = await upload.getHarness(
      MatButtonHarness.with({ text: "Upload" }),
    );
    expect(await uploadButton.isDisabled()).toBeTrue();
    await (await upload.getHarness(MatStepperPreviousHarness)).click();
    expect(await files.isSelected()).toBeTrue();
    expect(await mapMetadata.getValue()).toBe("Example map metadata");

    await (await files.getHarness(MatStepperPreviousHarness)).click();
    expect(await login.isSelected()).toBeTrue();
    await (
      await login.getHarness(MatButtonHarness.with({ text: "Back" }))
    ).click();
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeTrue();
    const restarted = await startWorkflow(loader, "OneDep");
    const [restartedLogin, restartedFiles] = await restarted.getSteps();
    expect(await restartedLogin.isSelected()).toBeTrue();
    const restartedKey = await restartedLogin.getHarness(keyField);
    expect(await restartedKey.getValue()).toBe("");
    await (await restartedLogin.getHarness(MatStepperNextHarness)).click();
    const [restartedMap] =
      await restartedFiles.getAllHarnesses(MatCheckboxHarness);
    expect(await restartedMap.isChecked()).toBeFalse();
    await restartedMap.check();
    const restartedMetadata = await restartedFiles.getHarness(MatInputHarness);
    expect(await restartedMetadata.getValue()).toBe("");
  });

  it("shows only the current route's dataset to an owner-group member", async () => {
    config.datasetDepositionEnabled = true;
    config.datasetDepositionEndpoint = "/depositions";
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    await startWorkflow(loader, "OneDep");

    await harness.navigateByUrl("/datasets/next-dataset/deposition");
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeFalse();

    store.overrideSelector(selectCurrentDataset, {
      ...dataset,
      pid: "next-dataset",
    });
    store.refreshState();
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeTrue();

    await startWorkflow(loader, "EMPIAR");
    store.overrideSelector(selectIsLoggedIn, false);
    store.refreshState();
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();

    store.overrideSelector(selectIsLoggedIn, true);
    store.refreshState();
    expect(await loader.hasHarness(MatStepperHarness)).toBeFalse();
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeTrue();
  });

  it("denies non-members and signed-out users but allows signed-in admins", async () => {
    config.datasetDepositionEnabled = true;
    config.datasetDepositionEndpoint = "/depositions";
    store.overrideSelector(selectUserAccessGroups, []);
    const harness = await RouterTestingHarness.create(depositionUrl);
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    expect(harness.routeNativeElement.textContent).toContain(
      "Deposition unavailable",
    );
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeFalse();

    store.overrideSelector(selectIsAdmin, true);
    store.refreshState();
    harness.detectChanges();
    expect(harness.routeNativeElement.textContent).toContain(
      "Deposition unavailable",
    );
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeFalse();

    store.overrideSelector(selectIsLoggedIn, false);
    store.refreshState();
    expect(await loader.hasHarness(MatRadioGroupHarness)).toBeFalse();
  });
});

import { Component } from "@angular/core";
import { FormControl, FormGroup } from "@angular/forms";

@Component({
  selector: "app-onedep-workflow",
  templateUrl: "./onedep-workflow.component.html",
  styleUrls: ["../deposition-dialog.scss"],
  standalone: false,
})
export class OnedepWorkflowComponent {
  readonly steps = [
    "Log in to OneDep",
    "Choose files and add metadata",
    "Upload",
  ];
  activeStep = 0;

  readonly oneDepKey = new FormControl("", { nonNullable: true });
  readonly exampleFiles = ["example-map.mrc", "example-model.cif"].map(
    (name) => ({
      name,
      draft: new FormGroup({
        selected: new FormControl(false, { nonNullable: true }),
        metadata: new FormControl("", { nonNullable: true }),
      }),
    }),
  );

  next(): void {
    this.activeStep = Math.min(this.activeStep + 1, this.steps.length - 1);
  }

  back(): void {
    this.activeStep = Math.max(this.activeStep - 1, 0);
  }
}

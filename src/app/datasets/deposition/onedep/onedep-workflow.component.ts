import { Component, EventEmitter, Output } from "@angular/core";
import { FormControl, FormGroup } from "@angular/forms";

@Component({
  selector: "app-onedep-workflow",
  templateUrl: "./onedep-workflow.component.html",
  standalone: false,
})
export class OnedepWorkflowComponent {
  @Output() backToChooser = new EventEmitter<void>();

  readonly exampleFiles = ["example-map.mrc", "example-model.cif"].map(
    (name) => ({
      name,
      draft: new FormGroup({
        selected: new FormControl(false, { nonNullable: true }),
        metadata: new FormControl("", { nonNullable: true }),
      }),
    }),
  );
}

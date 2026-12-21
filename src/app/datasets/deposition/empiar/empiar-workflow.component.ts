import { Component } from "@angular/core";

@Component({
  selector: "app-empiar-workflow",
  templateUrl: "./empiar-workflow.component.html",
  styleUrls: ["../deposition-dialog.scss"],
  standalone: false,
})
export class EmpiarWorkflowComponent {
  readonly steps = ["Download metadata file"];
}

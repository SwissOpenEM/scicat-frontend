import { Component, EventEmitter, Output } from "@angular/core";

@Component({
  selector: "app-empiar-workflow",
  templateUrl: "./empiar-workflow.component.html",
  standalone: false,
})
export class EmpiarWorkflowComponent {
  @Output() backToChooser = new EventEmitter<void>();
}

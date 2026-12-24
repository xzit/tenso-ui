import * as React from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** What Field sets on the control inside it. */
interface ControlProps {
  id?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
}

export interface FieldOwnProps {
  /** Name of the field, over it. */
  label: React.ReactNode;
  /** Hides the label from view, for a field whose placeholder already says it. Screen readers still say it. */
  hideLabel?: boolean;
  /** Short help under the field, such as what the value is for. */
  description?: React.ReactNode;
  /** What is wrong with the value. Turns the field red and shows under it. */
  error?: React.ReactNode;
  /** Something at the end of the same row, such as a button. */
  end?: React.ReactNode;
  /** One control: an `Input`, `Textarea`, `Select` or `NumberField`, or your own if it takes `id` and the `aria-*` props. */
  children: React.ReactElement<ControlProps>;
}

/**
 * A control with its label, help and error. It joins them by `id`, so a press on the label focuses the control and
 * screen readers say the help and the error along with it.
 */
export function Field({
  label,
  hideLabel = false,
  description,
  error,
  end,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & FieldOwnProps) {
  const generated = React.useId();
  const id = children.props.id ?? generated;
  const describedBy = [
    children.props["aria-describedby"],
    description && `${id}-description`,
    error && `${id}-error`,
  ].filter(Boolean);

  const control = React.cloneElement(children, {
    id,
    "aria-invalid": error ? true : children.props["aria-invalid"],
    "aria-describedby": describedBy.length > 0 ? describedBy.join(" ") : undefined,
  });

  return (
    <div
      data-slot="field"
      data-invalid={error ? "" : undefined}
      className={cn("flex flex-col gap-2", className)}
      {...props}
    >
      <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      {end ? (
        <div className="flex gap-2">
          {control}
          {end}
        </div>
      ) : (
        control
      )}
      {description && (
        <p id={`${id}-description`} data-slot="field-description" className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          data-slot="field-error"
          role="alert"
          className="text-sm text-destructive-muted-foreground"
        >
          {error}
        </p>
      )}
    </div>
  );
}

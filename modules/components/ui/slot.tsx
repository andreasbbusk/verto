"use client";

import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

export function Slot({
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }) {
  return useRender({
    defaultTagName: "span",
    render: React.isValidElement(children) ? children : undefined,
    props,
  });
}

export function childRender(
  asChild: boolean | undefined,
  children: React.ReactNode,
) {
  if (asChild && React.isValidElement(children)) {
    return { render: children, children: undefined };
  }

  return { render: undefined, children };
}

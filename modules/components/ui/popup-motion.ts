const easeOut = "ease-[cubic-bezier(0.23,1,0.32,1)]";

export const overlayMotion = `transition-opacity duration-200 ${easeOut} data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:duration-100`;

export const dialogMotion = `transition-[opacity,scale] duration-200 ${easeOut} data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 motion-reduce:duration-100 motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100`;

export const anchoredPopupMotion = `origin-(--transform-origin) transition-[opacity,scale] duration-150 ${easeOut} data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:duration-100 motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100`;

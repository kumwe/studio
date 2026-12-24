# ADR 0049 — One bounded scroll model for canvas and publication

Status: Proposed. Amends [ADR 0028](0028-portable-semantic-web-renderer.md) for the ninth runtime family.
Applies to STUDIO-PROD-003, 010, 011, 013 and 015.

## Decision

A block can refine parallax with ordered stops in the portable motion record. Each track is independent.
The editor and the single published enhancement file evaluate the same interpolation against the visible
scrolling surface. A host can supply a viewport in frame coordinates and then read transformed hit boxes.
There is no script in a draft document, author-supplied expression, selector or CSS value. An invalid
record activates no enhancement. Keyboard editing uses native inputs and buttons.

## Consequences

A host adopts the new schema, renderer, browser manifest and motion capability together. Existing
direction and distance keep their meaning. Custom tracks require opt-in and remain dormant when another
animation is selected. Browser-native view timelines alone cannot incorporate an external editor pane,
a parent trigger and mixed-unit offsets in a full-height frame. Without JavaScript, custom tracks leave
the original semantic content in place. Reduced motion and printing restore the unmodified presentation.
The presentation vector pins the renderer attribute and need signal. Browser tests exercise real scroll.

# Engineering Large Language Models

By Yury Kirpichev · Public edition, October 12, 2026

[Read the book](https://ykirpichev.github.io/llm-book-site/) · [Download the PDF](https://ykirpichev.github.io/llm-book-site/engineering-large-language-models.pdf)

68 chapters on model foundations, training, inference, accelerators, distributed systems and application engineering, including diffusion transformers and flow matching. The reader includes diagrams, typeset mathematics, search and five optional companions.

This repository contains the generated reading site and its 505-page PDF. It does not contain the private authoring repository or its history. Corrections are welcome through [Issues](https://github.com/ykirpichev/llm-book-site/issues).

## Review and validation

The edition received chapter-by-chapter AI-assisted technical and editorial review. It has not received independent human technical review or professional copy editing. Document and CPU reference checks pass; CUDA/NCCL and multi-GPU performance remain unverified on target hardware. The learned-flow experiment trains a small two-dimensional MLP, not a diffusion transformer. [Read the validation summary](https://ykirpichev.github.io/llm-book-site/#about-this-edition).

## Hosting

The Pages workflow publishes only `site/` through an explicit manual dispatch with `publish=true` on `main`. It does not access private sources. Ordinary pushes do not deploy.

## Licenses

Book text and original figures: [CC BY 4.0](site/LICENSE-BOOK). Original code, including reader assets and embedded code examples: [MIT](site/LICENSE-CODE). See [the license scope](site/LICENSE). Third-party material retains its own terms.

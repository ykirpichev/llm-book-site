# Engineering Large Language Models

By Yury Kirpichev · Public edition, January 1, 2027

[Read the book](https://ykirpichev.github.io/llm-book-site/) · [Download the PDF](https://ykirpichev.github.io/llm-book-site/engineering-large-language-models.pdf)

98 chapters in 15 parts on model foundations, training, inference, accelerators, distributed systems and application engineering, including diffusion transformers and flow matching. The reader includes diagrams, typeset mathematics, offline search and five optional companions.

[Download the laboratory companion](https://ykirpichev.github.io/llm-book-site/llm-labs-v1.zip) · [SHA-256](https://ykirpichev.github.io/llm-book-site/llm-labs-v1.zip.sha256) · [Reading guide](https://ykirpichev.github.io/llm-book-site/introduction.html#working-with-the-examples)

The January edition adds experiments on scaling, million-token retrieval, reinforcement learning, expert placement, checkpoint recovery and multimodal training. The PDF has 867 pages and the reader includes 152 figures.

Explore the [SmolLM2 memory estimator](https://ykirpichev.github.io/llm-book-site/98-an-executable-research-record.html#workbench) and [download the PyTorch companion](https://ykirpichev.github.io/llm-book-site/98-an-executable-research-record.html#registry). Chapters 84–98 include 15 reproducible CPU studies with six pretrained checkpoints.

[Part X](https://ykirpichev.github.io/llm-book-site/part-10.html) develops reinforcement learning for language models. [Part XI](https://ykirpichev.github.io/llm-book-site/part-11.html) follows masked diffusion from training to reward optimization.

The December 30 revision follows gradients from [softmax and attention](https://ykirpichev.github.io/llm-book-site/04-how-training-changes-the-model.html#differentiate-one-softmax-row) to [FlashAttention backward](https://ykirpichev.github.io/llm-book-site/32-flashattention-and-io-aware-exact-attention.html#flashattention-backward-one-tile-at-a-time) and [Ring Attention and Ulysses](https://ykirpichev.github.io/llm-book-site/40-tensor-sequence-and-context-parallelism.html#distributed-flashattention-backward). It expands the coverage of long contexts, mixture-of-experts training and serving, and low-precision arithmetic.

The revised [reading guide](https://ykirpichev.github.io/llm-book-site/introduction.html#working-with-the-examples) includes a route through 23 standalone Python examples. The [decision index](https://ykirpichev.github.io/llm-book-site/68-glossary-and-decision-index.html#decision-index) links 17 symptoms to specific sections, with page numbers in print.

The illustrated revision adds eight new walkthroughs. [Chapter 32](https://ykirpichev.github.io/llm-book-site/32-flashattention-and-io-aware-exact-attention.html#merge-independently-computed-attention-partitions) shows how to merge attention results across unequal partitions. [Chapter 57](https://ykirpichev.github.io/llm-book-site/57-diffusion-transformers-flow-matching-and-parallel-generation.html#swap-the-scores-and-replay-the-edits) replays 768 synthetic drafts with swapped confidence scores.

The December edition compares FlashAttention 1–4, works through GPU, TPU and Trainium deployment choices, and explores reinforcement learning for diffusion models. Three chapters now open with a concrete failure and put the full experiments in separate sections.

- [When does parallel drafting pay?](https://ykirpichev.github.io/llm-book-site/22-sampling-structured-output-and-speculative-decoding.html#when-does-parallel-drafting-pay) Chapter 22 compares DFlash and EAGLE-3 and includes a runnable Python example with illustrative timings.
- [Chapter 24](https://ykirpichev.github.io/llm-book-site/24-quantization-compression-and-adapter-serving.html#turboquant-and-the-cost-of-a-cache-hit) calculates the memory budget for a compressed KV cache.
- [Chapter 35](https://ykirpichev.github.io/llm-book-site/35-kernel-engineering-profiling-and-correctness.html) investigates a correct kernel that runs slower than the baseline.
- [Chapter 48](https://ykirpichev.github.io/llm-book-site/48-rag-vector-search-and-evaluation-pipelines.html) traces a wrong answer back through retrieval and generation.
- [Chapter 57](https://ykirpichev.github.io/llm-book-site/57-diffusion-transformers-flow-matching-and-parallel-generation.html) follows the decisions that earn a reward during denoising.

This repository contains the generated reading site and its 790-page PDF. It does not contain the private authoring repository or its history. Corrections are welcome through [Issues](https://github.com/ykirpichev/llm-book-site/issues).

## Review and validation

The edition received chapter-by-chapter AI-assisted technical and editorial review. It has not received independent human technical review or professional copy editing. Document and CPU reference checks pass; CUDA/NCCL and multi-GPU performance remain unverified on target hardware. The learned-flow experiment trains a small two-dimensional MLP. The token revision experiment uses synthetic data. [Read the validation summary](https://ykirpichev.github.io/llm-book-site/#about-this-edition).

## Hosting

The Pages workflow publishes only `site/` through an explicit manual dispatch with `publish=true` on `main`. It does not access private sources. Ordinary pushes do not deploy.

## Licenses

Book text and original figures: [CC BY 4.0](site/LICENSE-BOOK). Original code, including reader assets and embedded code examples: [MIT](site/LICENSE-CODE). See [the license scope](site/LICENSE). Third-party material retains its own terms.

# Image rights

The MIT licence covers the code only. It does **not** cover `examples/rose.png`
or the pictures in `docs/images/` made from it. The source file came from
Pngtree (stock artwork). Confirm your licence permits publishing it and using it
as a project logo before making this repository public.

To replace it with your own picture and regenerate everything:

    pip install -e ".[media,trace]" && playwright install chromium
    python scripts/make_media.py my-rose.png
    cp my-rose.png examples/rose.png

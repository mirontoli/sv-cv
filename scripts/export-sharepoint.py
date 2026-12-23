"""Read three SharePoint lists through Microsoft Graph v1.0 into a private snapshot."""

import argparse
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

from snapshot import LISTS, digest, new_directory, verify

GRAPH = "https://graph.microsoft.com/v1.0/"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def get(url, path=None):
    if not url.startswith(GRAPH):
        raise ValueError("Unexpected Graph destination")
    request = Request(url, headers={"Authorization": "Bearer " + os.environ["GRAPH_TOKEN"]})
    try:
        with build_opener(NoRedirect).open(request, timeout=60) as response:
            raw = response.read()
    except HTTPError as error:
        raise SystemExit(f"Graph returned HTTP {error.code}") from None
    except (URLError, TimeoutError, ValueError):
        raise SystemExit("Check Graph connectivity and token configuration") from None
    if path:
        path.write_bytes(raw)
    return json.loads(raw.decode("utf-8"))


def pages(url, folder=None, kind=None):
    seen = set()
    while url:
        if url in seen:
            raise ValueError("Repeated Graph page")
        seen.add(url)
        path = folder / f"{kind}-{len(seen):03}.json" if folder else None
        page = get(url, path)
        yield from page["value"]
        url = page.get("@odata.nextLink")


def index(items):
    result = {}
    for item in items:
        if item["id"] in result:
            raise ValueError("Duplicate Graph ID")
        result[item["id"]] = (item["eTag"], item["fields"])
    return result


def export(site, output):
    root = new_directory(output)
    base = GRAPH + "sites/" + get(GRAPH + "sites/" + site)["id"] + "/lists"
    lists = {row["displayName"]: base + "/" + row["id"]
             for row in pages(base + "?$select=id,displayName")}
    targets = {}
    for name in LISTS:
        url = lists[name]
        folder = root / name.replace(" ", "-")
        folder.mkdir()
        get(url, folder / "list.json")
        columns = list(pages(url + "/columns", folder, "columns"))
        print(name, "columns", len(columns))
        targets[name] = (url + "/items?$expand=fields&$top=", folder)

    for name, (url, folder) in targets.items():
        saved = index(pages(url + "300", folder, "items"))
        if saved != index(pages(url + "197")):
            raise ValueError(f"Source changed or incomplete export for {name}")

    with (root / "SHA256SUMS").open("x", encoding="utf-8") as manifest:
        for path in sorted(root.glob("*/*.json")):
            print(digest(path), path.relative_to(root).as_posix(), sep="  ", file=manifest)
    verify(root)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", help="Graph site ID or hostname:/sites/path")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if not os.environ.get("GRAPH_TOKEN"):
        parser.error("Set GRAPH_TOKEN through a secret manager")
    export(args.site, args.output)

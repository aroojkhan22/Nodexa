from mcp.server.fastmcp import FastMCP

mcp = FastMCP("Nodexa service catalog")
CATALOG = {
    "Store": "storefront, checkout and payments",
    "Mobile": "mobile user flows and device support",
    "Website": "site structure, design and forms",
}


@mcp.tool()
def service_scope(service: str) -> str:
    """Look up the discovery checklist for Store, Mobile or Website."""
    return CATALOG[service]


if __name__ == "__main__":
    mcp.run(transport="stdio")

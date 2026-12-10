import asyncio

import mistralai.workflows as workflows

from worker.workflows.qa_tests import LabQaTestsWorkflow


async def main() -> None:
    await workflows.run_worker([LabQaTestsWorkflow])


if __name__ == "__main__":
    asyncio.run(main())

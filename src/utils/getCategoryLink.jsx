import Link from "next/link"

const getProductTopCategoryLink = (category, sub, subSub) => {
    return <>
        <Link className="hover:text-cyan-700" href='/'>Home</Link>

        {category && <span>/</span>}
        <Link className="hover:text-cyan-700" href={`/search?category=${category?._id}`}>{category?.name}</Link>

        {sub && <span>/</span>}
        <Link className="hover:text-cyan-700" href={`/search?sub=${sub?._id}`}>{sub?.name}</Link>

        {subSub && <span>/</span>}
        <Link className="hover:text-cyan-700" href={`/search?subsub=${subSub?._id}`}>{subSub?.name}</Link>

    </>
}

export default getProductTopCategoryLink
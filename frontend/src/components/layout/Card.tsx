import React from 'react';

interface Props {

children: React.ReactNode;

className?: string;

}

export default function Card({

children,

className=''

}:Props){

return(

<div

className={`

bg-white

dark:bg-gray-800

text-gray-900

dark:text-white

border

border-gray-200

dark:border-gray-700

rounded-xl

shadow-sm

${className}

`}

>

{children}

</div>

);

}